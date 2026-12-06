import '../styles/global.css';
import { AppProps } from 'next/app';

// Google Tag Manager / gtag is deliberately not loaded here: this renderer has a privileged IPC
// bridge (install, settings), and a third-party script that cannot be pinned with SRI must not run
// in it. If analytics are needed, send events from the main process instead.
const App = ({ Component, pageProps }: AppProps) => {
  return <Component {...pageProps} />;
};

export default App;
