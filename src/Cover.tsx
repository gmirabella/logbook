import { Artwork } from './Banner';
import React, { useEffect, useState } from 'react';
import { Pressable, Image, Linking } from 'react-native';
import type { Title } from './data';
import { cover } from './catalog';
export default function Cover({ item, s, theme }: { item: Title; s: number; theme: string }) {
  const [art, setArt] = useState<Awaited<ReturnType<typeof cover>>>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const ctrl = new AbortController();
    const id = setTimeout(() => ctrl.abort(), 7000);
    cover(item, ctrl.signal)
      .then((result) => {
        if (!ctrl.signal.aborted) setArt(result);
      })
      .finally(() => clearTimeout(id));
    return () => {
      ctrl.abort();
      clearTimeout(id);
    };
  }, [item.id]);
  if (!art) return null;
  return (
    <Pressable
      disabled={!ready}
      accessibilityLabel="Artwork source"
      onPress={() => Linking.openURL(art.credit).catch(() => {})}
      style={{ width: ready ? 48 * s : 0, overflow: 'hidden' }}
    >
      {ready ? (
        <Artwork source={{ uri: art.url }} theme={theme} width={42 * s} height={60 * s} />
      ) : (
        <Image
          onError={() => setArt(null)}
          onLoad={(e) => setReady(e.nativeEvent.source.width > 1)}
          resizeMode="contain"
          source={{ uri: art.url }}
          style={{ width: 42 * s, height: 60 * s }}
        />
      )}
    </Pressable>
  );
}
