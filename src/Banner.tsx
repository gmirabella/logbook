import React, { memo } from 'react';
import { Image, type ImageSourcePropType } from 'react-native';
import Svg, { Defs, Image as Picture, Filter, FeColorMatrix } from 'react-native-svg';
import { inks, inkMatrix, isMonochrome } from './ink';
import { plates } from './plates';

type Frame = { theme: string; width: number; height: number };

function Ink({ theme, plate }: { theme: string; plate: boolean }) {
  return (
    <Defs>
      <Filter
        id="ink"
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        x="0%"
        y="0%"
        width="100%"
        height="100%"
      >
        <FeColorMatrix type="matrix" values={inkMatrix(theme, plate)} />
      </Filter>
    </Defs>
  );
}

export const Banner = memo(function Banner({ theme, width, height, index }: Frame & { index: number }) {
  const scene = plates[index];
  const [top, bottom] = scene.band;
  const h = Math.min(height, (width * (bottom - top)) / 1536);
  const sourceHeight = (h * 1024) / (bottom - top);
  const y = (-top * sourceHeight) / 1024;
  return (
    <Svg
      key={index}
      accessible={false}
      width={width}
      height={h}
      style={{ backgroundColor: inks[theme][0] }}
    >
      <Ink theme={theme} plate />
      <Picture
        href={scene.image}
        width={width}
        height={sourceHeight}
        y={y}
        preserveAspectRatio="none"
        filter="url(#ink)"
      />
    </Svg>
  );
});

export function Artwork({ theme, width, height, source }: Frame & { source: ImageSourcePropType }) {
  if (!isMonochrome(theme))
    return <Image source={source} resizeMode="contain" fadeDuration={0} style={{ width, height }} />;
  return (
    <Svg width={width} height={height}>
      <Ink theme={theme} plate={false} />
      <Picture
        href={source}
        width={width}
        height={height}
        preserveAspectRatio="xMidYMid meet"
        filter="url(#ink)"
      />
    </Svg>
  );
}
