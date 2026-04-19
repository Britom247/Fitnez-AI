import React from "react";
import { Ionicons } from "@expo/vector-icons";
import { StyleProp, Text, TextStyle, TouchableOpacity, View, ViewStyle } from "react-native";

export type ChipOption = { key: string; label: string };

const ExpoVideo = (() => {
  try {
    return require("expo-video");
  } catch {
    return null;
  }
})();

const VideoView = ExpoVideo?.VideoView as React.ComponentType<any> | undefined;
const useVideoPlayer = ExpoVideo?.useVideoPlayer as
  | ((source: string | any, setup?: (player: any) => void) => any)
  | undefined;

type ChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
  textStyle?: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  chipStyle: StyleProp<ViewStyle>;
  chipActiveStyle: StyleProp<ViewStyle>;
  chipTextStyle: StyleProp<TextStyle>;
  chipTextActiveStyle: StyleProp<TextStyle>;
};

export function Chip({
  label,
  active,
  onPress,
  textStyle,
  style,
  chipStyle,
  chipActiveStyle,
  chipTextStyle,
  chipTextActiveStyle
}: ChipProps) {
  return (
    <TouchableOpacity style={[chipStyle, style, active && chipActiveStyle]} onPress={onPress}>
      <Text style={[chipTextStyle, textStyle, active && chipTextActiveStyle]}>{label}</Text>
    </TouchableOpacity>
  );
}

type MemoChipGroupProps = {
  options: ChipOption[];
  selectedKey: string;
  onSelect: (key: string) => void;
  optionWrapStyle: StyleProp<ViewStyle>;
  chipStyle: StyleProp<ViewStyle>;
  chipActiveStyle: StyleProp<ViewStyle>;
  chipTextStyle: StyleProp<TextStyle>;
  chipTextActiveStyle: StyleProp<TextStyle>;
};

export const MemoChipGroup = React.memo(function MemoChipGroup({
  options,
  selectedKey,
  onSelect,
  optionWrapStyle,
  chipStyle,
  chipActiveStyle,
  chipTextStyle,
  chipTextActiveStyle
}: MemoChipGroupProps) {
  return (
    <View style={optionWrapStyle}>
      {options.map((option) => (
        <Chip
          key={option.key}
          active={selectedKey === option.key}
          label={option.label}
          onPress={() => onSelect(option.key)}
          chipStyle={chipStyle}
          chipActiveStyle={chipActiveStyle}
          chipTextStyle={chipTextStyle}
          chipTextActiveStyle={chipTextActiveStyle}
        />
      ))}
    </View>
  );
});

type MetricPillProps = {
  label: string;
  value: string;
  containerStyle: StyleProp<ViewStyle>;
  labelStyle: StyleProp<TextStyle>;
  valueStyle: StyleProp<TextStyle>;
};

export function MetricPill({ label, value, containerStyle, labelStyle, valueStyle }: MetricPillProps) {
  return (
    <View style={containerStyle}>
      <Text style={labelStyle}>{label}</Text>
      <Text style={valueStyle}>{value}</Text>
    </View>
  );
}

type EmbeddedVideoProps = {
  source: any;
  autoplay: boolean;
  muted: boolean;
  controls: boolean;
  loop?: boolean;
  replayToken?: number;
  style: StyleProp<ViewStyle>;
  fallbackStyle: StyleProp<ViewStyle>;
  fallbackTextStyle: StyleProp<TextStyle>;
};

export function EmbeddedVideo({
  source,
  autoplay,
  muted,
  controls,
  loop,
  replayToken,
  style,
  fallbackStyle,
  fallbackTextStyle
}: EmbeddedVideoProps) {
  if (!VideoView || !useVideoPlayer) {
    return (
      <View style={style}>
        <View style={fallbackStyle}>
          <Ionicons name="videocam-outline" size={22} color="#0EA5E9" />
          <Text style={fallbackTextStyle}>Video Preview</Text>
        </View>
      </View>
    );
  }

  const player = useVideoPlayer(source, (p) => {
    p.loop = loop ?? false;
    p.muted = muted;
    if (autoplay) p.play();
  });

  const videoKey = `${typeof source === "string" ? source : String(source)}_${controls ? "controls" : "inline"}_${replayToken ?? 0}`;

  return (
    <VideoView
      key={videoKey}
      player={player}
      style={style}
      nativeControls={controls}
      contentFit="contain"
      fullscreenOptions={{ enable: true }}
      allowsPictureInPicture
    />
  );
}
