import type { CapacitorConfig } from '@capacitor/cli';

// 번들 ID 는 임시값이다. 바꿀 때는 여기와 ios/App/App.xcodeproj/project.pbxproj(PRODUCT_BUNDLE_IDENTIFIER),
// android/app/build.gradle(namespace·applicationId), android/app/src/main/res/values/strings.xml,
// MainActivity.java 의 package 와 폴더를 함께 바꾼다.
const config: CapacitorConfig = {
  appId: 'kr.yesall.lovelyledger',
  appName: 'Lovely Ledger',
  webDir: 'dist',
  backgroundColor: '#FFF8F7',
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#FFF8F7',
    },
    StatusBar: {
      style: 'LIGHT',
    },
    Keyboard: {
      resize: 'native',
    },
    SystemBars: {
      initialViewportFitValueHint: 'cover',
    },
  },
};

export default config;
