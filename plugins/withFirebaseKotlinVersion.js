const { withGradleProperties } = require('expo/config-plugins');

module.exports = function withFirebaseKotlinVersion(config) {
  return withGradleProperties(config, (mod) => {
    const property = mod.modResults.find(
      (item) =>
        item.type === 'property' && item.key === 'android.kotlinVersion',
    );
    if (property) {
      property.value = '2.4.0';
    } else {
      mod.modResults.push({
        type: 'property',
        key: 'android.kotlinVersion',
        value: '2.4.0',
      });
    }
    return mod;
  });
};
