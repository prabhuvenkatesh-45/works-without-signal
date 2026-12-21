import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { COLORS } from '../constants/colors';

const APP_LOGO = require('../assets/images/app-logo.png');

/**
 * Circular brand emblem rendered from the bundled app-logo.png asset.
 */
  export function AppLogo({ size = 42 }) {
    const radius = size / 2;

    return (
      <View
        style={[
          styles.frame,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
        ]}
        accessible={false}>
      <Image
          source={APP_LOGO}
          style={{
            width: size,
            height: size,
            borderRadius: radius,
          }}
          resizeMode="cover"
        />
      </View>
    );
  }

  const styles = StyleSheet.create({
    frame: {
      backgroundColor: COLORS.surface,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
  });
