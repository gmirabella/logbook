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
  // The originals are individual 336x129 prints. New panoramas share
  // a sheet. The SVG viewport clips the other rows at every density.
  const band = scene.band;
  const h = band ? Math.min(height, (width * (band[1] - band[0])) / 1536) : height;
  const sourceHeight = band ? (h * 1024) / (band[1] - band[0]) : Math.max(height, (width * 129) / 336);
  const y = band ? (-band[0] * sourceHeight) / 1024 : (height - sourceHeight) / 2;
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
