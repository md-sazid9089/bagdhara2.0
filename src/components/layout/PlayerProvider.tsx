'use client'

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'

import { Player, type PlayerState } from '@/lib/client/player'
import type { PlayerConfig, Track } from '@/types/content'

const Context = createContext<{ player: Player | null; idle: PlayerState }>(null!)
const noSubscription = () => () => {}

// Kept outside React, so moving between pages never restarts the music.
let shared: Player | null = null

export function PlayerProvider({ tracks, config, children }: { tracks: Track[]; config: PlayerConfig; children: ReactNode }) {
  const [player, setPlayer] = useState<Player | null>(null)
  useEffect(() => {
    if (!tracks.length) return
    const isNew = !shared
    shared ??= new Player(tracks, config)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the player needs the browser, so it can only start here
    setPlayer(shared)
    if (isNew) shared.autoplay()
  }, [tracks, config])

  const start = Math.max(0, tracks.findIndex((track) => track.id === config.startId))
  const [idle] = useState<PlayerState>({ index: start, playing: false, loading: false, unavailable: false, url: null, usingVideo: false, touched: false, open: true })
  return <Context.Provider value={{ player, idle }}>{children}</Context.Provider>
}

export function usePlayer() {
  const { player, idle } = useContext(Context)
  const state = useSyncExternalStore(player?.subscribe ?? noSubscription, player?.snapshot ?? (() => idle), () => idle)
  return { player, state }
}
