import React from 'react';
import MaskedView from '@react-native-masked-view/masked-view';
import { LinearGradient } from 'expo-linear-gradient';
import { Text } from 'react-native';
import { GRADIENTS } from '../constants/colors';

export default function GradientText({ style, children, ...props }) {
  return (
    <MaskedView maskElement={<Text style={[{ color: '#fff' }, style]} {...props}>{children}</Text>}>
      <LinearGradient
        colors={GRADIENTS.primary}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Text style={[style, { opacity: 0 }]} {...props}>{children}</Text>
      </LinearGradient>
    </MaskedView>
  );
}
