import { WebView } from 'react-native-webview';

type Props = { url: string };

export function PageFrame({ url }: Props) {
  return <WebView source={{ uri: url }} style={{ flex: 1, backgroundColor: '#000' }} />;
}
