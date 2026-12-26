import React, { useEffect, useRef, useState } from 'react';
import { BackHandler, Platform, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { StatusBar } from 'expo-status-bar';
import { registerRootComponent } from 'expo';
import { StorageAccessFramework as SAF } from 'expo-file-system/legacy';
import html from './generated.json';

const source = { html, baseUrl: 'https://logbook.invalid/' };

async function saveCSV(csv) {
  if (Platform.OS !== 'android') return 'Use Android to export';
  try {
    const folder = await SAF.requestDirectoryPermissionsAsync();
    if (!folder.granted) return 'Save cancelled';
    const name = 'Logbook-' + new Date().toISOString().replace(/[:.]/g, '-') + '.csv';
    const uri = await SAF.createFileAsync(folder.directoryUri, name, 'text/csv');
    await SAF.writeAsStringAsync(uri, csv);
    return 'CSV saved';
  } catch {
    return 'Save failed. Try another folder.';
  }
}

function App() {
  const view = useRef(null);
  const [pocket, setPocket] = useState(true);
  const surface = [styles.screen, pocket ? styles.pocket : styles.studio];
  useEffect(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', () => {
      view.current?.injectJavaScript(
        "if (typeof back === 'function') back(); else window.ReactNativeWebView.postMessage('exit'); true;"
      );
      return true;
    });
    return () => listener.remove();
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView style={surface}>
        <StatusBar style={pocket ? 'dark' : 'light'} />
        <WebView
          ref={view}
          onLoadEnd={() => view.current?.requestFocus()}
          style={surface}
          source={source}
          originWhitelist={['https://logbook.invalid']}
          onMessage={event => {
            const message = event.nativeEvent.data;
            if (message === 'theme:day') setPocket(true);
            if (message === 'theme:night') setPocket(false);
            if (message.startsWith('{')) {
              let data;
              try { data = JSON.parse(message); } catch { return; }
              if (data?.kind === 'csv' && typeof data.csv === 'string') {
                saveCSV(data.csv).then(result => view.current?.injectJavaScript(
                  'window.onExportResult?.(' + JSON.stringify(result) + ');true;'
                ));
              }
            }
            if (message === 'exit') BackHandler.exitApp();
          }}
          textZoom={100}
          domStorageEnabled
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          overScrollMode="never"
          keyboardDisplayRequiresUserAction={false}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  pocket: { backgroundColor: '#f2efe6' },
  studio: { backgroundColor: '#121814' },
});
registerRootComponent(App);
