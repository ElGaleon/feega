export const DICTATE_SOURCE = `import AVFoundation
import Foundation
import Speech

setvbuf(stdout, nil, _IOLBF, 0)

func emit(_ event: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: event), let line = String(data: data, encoding: .utf8) else { return }
  print(line)
}

func quit() -> Never {
  emit(["event": "exit"])
  exit(0)
}

func fail(_ code: String) -> Never {
  emit(["event": "error", "code": code])
  quit()
}

emit(["event": "pid", "pid": Int(getpid())])

let args = CommandLine.arguments
let localeId = args.count > 1 ? args[1] : Locale.current.identifier
let filePath = args.count > 2 ? args[2] : nil

guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: localeId)), recognizer.isAvailable, recognizer.supportsOnDeviceRecognition else {
  fail("unavailable")
}

let authorised = DispatchSemaphore(value: 0)
var speechStatus = SFSpeechRecognizerAuthorizationStatus.notDetermined
SFSpeechRecognizer.requestAuthorization { status in
  speechStatus = status
  authorised.signal()
}
authorised.wait()
guard speechStatus == .authorized else { fail("denied") }

let engine = AVAudioEngine()
var task: SFSpeechRecognitionTask?

func listen(_ request: SFSpeechRecognitionRequest) {
  request.requiresOnDeviceRecognition = true
  request.shouldReportPartialResults = true
  task = recognizer.recognitionTask(with: request) { result, error in
    if let result = result {
      emit(["event": "text", "text": result.bestTranscription.formattedString, "final": result.isFinal])
      if result.isFinal { quit() }
      return
    }
    if error != nil { quit() }
  }
}

if let path = filePath {
  let request = SFSpeechURLRecognitionRequest(url: URL(fileURLWithPath: path))
  listen(request)
  RunLoop.main.run()
}

let request = SFSpeechAudioBufferRecognitionRequest()

func startEngine() {
  let input = engine.inputNode
  let format = input.outputFormat(forBus: 0)
  guard format.sampleRate > 0 else { fail("no-input") }
  input.installTap(onBus: 0, bufferSize: 4096, format: format) { buffer, _ in
    request.append(buffer)
    guard let samples = buffer.floatChannelData?[0] else { return }
    let count = Int(buffer.frameLength)
    var sum: Float = 0
    for i in 0..<count { sum += samples[i] * samples[i] }
    emit(["event": "level", "v": min(1, Double((sum / Float(max(count, 1))).squareRoot()) * 6)])
  }
  engine.prepare()
  do { try engine.start() } catch { fail("no-input") }
  listen(request)
  emit(["event": "ready"])
}

func finish() {
  engine.stop()
  engine.inputNode.removeTap(onBus: 0)
  request.endAudio()
  DispatchQueue.main.asyncAfter(deadline: .now() + 4) { quit() }
}

signal(SIGINT, SIG_IGN)
signal(SIGTERM, SIG_IGN)
let interrupt = DispatchSource.makeSignalSource(signal: SIGINT, queue: .main)
interrupt.setEventHandler { finish() }
interrupt.resume()
let terminate = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
terminate.setEventHandler { finish() }
terminate.resume()

switch AVCaptureDevice.authorizationStatus(for: .audio) {
case .authorized:
  startEngine()
case .notDetermined:
  AVCaptureDevice.requestAccess(for: .audio) { granted in
    DispatchQueue.main.async {
      if granted {
        startEngine()
      } else {
        fail("denied")
      }
    }
  }
default:
  fail("denied")
}

RunLoop.main.run()
`;
