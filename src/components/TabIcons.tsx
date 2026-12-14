import React from 'react';
import { View } from 'react-native';

export type IconName = 'group' | 'settle' | 'add' | 'reports' | 'settings';

interface Props {
  name: IconName;
  color: string;
  focused?: boolean;
  size?: number;
}

const STROKE = 1.85;

export function TabIcon({ name, color, size = 22 }: Props) {
  const base = {
    width: size,
    height: size,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  };
  switch (name) {
    case 'group':
      // Route / folded map icon
      return (
        <View testID="tab-icon-group" accessibilityLabel="Route icon" style={base}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <View
              style={{
                width: 5,
                height: 15,
                borderWidth: STROKE,
                borderColor: color,
                borderRadius: 2,
                transform: [{ skewY: '-10deg' }],
              }}
            />
            <View
              style={{
                width: 5,
                height: 15,
                borderWidth: STROKE,
                borderColor: color,
                borderRadius: 2,
                transform: [{ skewY: '10deg' }],
              }}
            />
            <View
              style={{
                width: 5,
                height: 15,
                borderWidth: STROKE,
                borderColor: color,
                borderRadius: 2,
                transform: [{ skewY: '-10deg' }],
              }}
            />
          </View>
        </View>
      );
    case 'add':
      // Plus icon for center violet FAB tab
      return (
        <View testID="tab-icon-add" accessibilityLabel="Add icon" style={base}>
          <View
            style={{
              position: 'absolute',
              width: 14,
              height: 2.2,
              backgroundColor: color,
              borderRadius: 2,
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: 2.2,
              height: 14,
              backgroundColor: color,
              borderRadius: 2,
            }}
          />
        </View>
      );
    case 'settle':
      // Two opposing transfer arrows
      return (
        <View testID="tab-icon-settle" accessibilityLabel="Settle icon" style={base}>
          <View style={{ width: 18, height: 18 }}>
            <View
              style={{
                position: 'absolute',
                top: 4,
                left: 1,
                width: 13,
                height: STROKE,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
            <View
              style={{
                position: 'absolute',
                top: 2,
                right: 1,
                width: 6,
                height: 6,
                borderTopWidth: STROKE,
                borderRightWidth: STROKE,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 4,
                right: 1,
                width: 13,
                height: STROKE,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
            <View
              style={{
                position: 'absolute',
                bottom: 2,
                left: 1,
                width: 6,
                height: 6,
                borderBottomWidth: STROKE,
                borderLeftWidth: STROKE,
                borderColor: color,
                transform: [{ rotate: '45deg' }],
              }}
            />
          </View>
        </View>
      );
    case 'reports':
      return (
        <View
          testID="tab-icon-reports"
          accessibilityLabel="Reports icon"
          style={[base, { flexDirection: 'row', alignItems: 'flex-end', gap: 3, paddingBottom: 2 }]}
        >
          {[9, 15, 11, 14].map((h, i) => (
            <View
              key={i}
              style={{ width: STROKE, height: h, backgroundColor: color, borderRadius: 1 }}
            />
          ))}
        </View>
      );
    case 'settings':
      return (
        <View testID="tab-icon-settings" accessibilityLabel="Settings icon" style={base}>
          {[0, 1, 2].map((row) => {
            const knobLeft = row === 0 ? 10 : row === 1 ? 4 : 11;
            return (
              <View key={row} style={{ width: 18, height: 6, justifyContent: 'center' }}>
                <View style={{ height: STROKE, backgroundColor: color, borderRadius: 1 }} />
                <View
                  style={{
                    position: 'absolute',
                    left: knobLeft,
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    borderWidth: STROKE,
                    borderColor: color,
                    backgroundColor: 'transparent',
                  }}
                />
              </View>
            );
          })}
        </View>
      );
  }
}

export const TAB_ICON_NAMES: IconName[] = ['group', 'settle', 'add', 'reports', 'settings'];
