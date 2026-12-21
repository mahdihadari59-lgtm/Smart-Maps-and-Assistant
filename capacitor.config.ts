const capacitorConfig = {
  appId: 'ir.hormozgan.hdp',
  appName: 'هرمزگان HDP',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#0f172a',
    buildOptions: {
      keystorePath: 'android-upload-key.keystore',
      keystoreAlias: 'smartmap',
      releaseType: 'AAB',
    },
  },
};

export default capacitorConfig;
