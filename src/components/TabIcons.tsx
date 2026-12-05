import React from 'react';
import { View } from 'react-native';

export type IconName = 'group' | 'add' | 'settle' | 'reports' | 'settings';

interface Props {
  name: IconName;
  color: string;
  focused?: boolean;
  size?: number;
}

const STROKE = 1.75;

export function TabIcon({ name, color, size = 24 }: Props) {
  const base = {
    width: size,
    height: size,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
  };
  switch (name) {
    case 'group':
      return (
        <View testID="tab-icon-group" accessibilityLabel="Group icon" style={base}>
          <View
            style={{
              width: 16,
              height: 20,
              borderWidth: STROKE,
              borderColor: color,
              borderRadius: 2,
              borderTopRightRadius: 6,
            }}
          >
            <View
              style={{
                marginTop: 7,
                marginHorizontal: 3,
                height: STROKE,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
            <View
              style={{
                marginTop: 3,
                marginHorizontal: 3,
                marginRight: 6,
                height: STROKE,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
          </View>
        </View>
      );
    case 'add':
      return (
        <View testID="tab-icon-add" accessibilityLabel="Add icon" style={base}>
          <View
            style={{
              width: 20,
              height: 20,
              borderWidth: STROKE,
              borderColor: color,
              borderRadius: 4,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                position: 'absolute',
                width: 10,
                height: STROKE,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
            <View
              style={{
                position: 'absolute',
                width: STROKE,
                height: 10,
                backgroundColor: color,
                borderRadius: 1,
              }}
            />
          </View>
        </View>
      );
    case 'settle':
      return (
        <View testID="tab-icon-settle" accessibilityLabel="Settle icon" style={base}>
          <View style={{ width: 20, height: 20 }}>
            <View
              style={{
                position: 'absolute',
                top: 4,
                left: 1,
                width: 14,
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
                width: 14,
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
          {[10, 16, 12, 14].map((h, i) => (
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
            const knobLeft = row === 0 ? 10 : row === 1 ? 5 : 12;
            return (
              <View key={row} style={{ width: 20, height: 6, justifyContent: 'center' }}>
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

export const TAB_ICON_NAMES: IconName[] = ['group', 'add', 'settle', 'reports', 'settings'];
