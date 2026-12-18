
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  SafeAreaView,
} from 'react-native';
import { WebView } from 'react-native-webview';

const videoId = 'WgexzAaT7P4';

const html = `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    html, body {
      width: 100%;
      height: 100%;
      background: #000;
      overflow: hidden;
    }

    iframe {
      width: 100%;
      height: 100%;
      border: none;
    }
  </style>
</head>

<body>
  <iframe
    src="https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&controls=1&rel=0"
    title="MindFeed YouTube Short"
    allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
    allowfullscreen
    referrerpolicy="strict-origin-when-cross-origin">
  </iframe>
</body>
</html>
`;

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <Text style={styles.logo}>
        MindFeed<Text style={styles.dot}>.</Text>
      </Text>

      <Text style={styles.heading}>Testing AutoPlay</Text>

      <Text style={styles.description}>
        Your video should start automatically.
      </Text>

      <View style={styles.videoContainer}>
        <WebView
          source={{
            html,
            baseUrl: 'https://www.youtube.com/',
          }}
          style={styles.webview}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          allowsInlineMediaPlayback={true}
          mediaPlaybackRequiresUserAction={false}
          allowsFullscreenVideo={true}
          originWhitelist={['*']}
        />
      </View>

      <Text style={styles.footer}>
        LESS SCROLLING. MORE LEARNING.
      </Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#10111A',
    paddingHorizontal: 16,
    paddingTop: 15,
  },
  logo: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 15,
  },
  dot: {
    color: '#A78BFA',
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 20,
  },
  description: {
    color: '#B4B4C3',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  videoContainer: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 15,
  },
  webview: {
    flex: 1,
    backgroundColor: '#000000',
  },
  footer: {
    color: '#A6A6B5',
    fontSize: 10,
    letterSpacing: 2,
    textAlign: 'center',
    paddingVertical: 18,
  },
});
