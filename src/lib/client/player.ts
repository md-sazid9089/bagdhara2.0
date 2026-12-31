import type { PlayerConfig, Track } from '@/types/content'

import { track as count } from './track'

const STORE = 'bagdhara.player'
const YOUTUBE_API = 'https://www.youtube.com/iframe_api'

type YouTubePlayer = { loadVideoById(id: string): void; playVideo(): void; pauseVideo(): void; getIframe(): HTMLIFrameElement }
type YouTubeEvent = { data: number; target: YouTubePlayer }
declare global {
  interface Window {
    YT?: { Player: new (element: HTMLElement, options: object) => YouTubePlayer }
    onYouTubeIframeAPIReady?: () => void
  }
}

export type PlayerState = {
  index: number
  playing: boolean
  loading: boolean
  /** Neither a recording nor an embedded video can play here. */
  unavailable: boolean
  /** The official video for the current song, when there is one. */
  url: string | null
  usingVideo: boolean
  /** The visitor has pressed play at least once. */
  touched: boolean
  /** The large player may show. When false it stays docked in the navigation. */
  open: boolean
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** The only audio source on the site. Every control reads and changes this one object. */
export class Player {
  readonly audio = new Audio()
  private listeners = new Set<() => void>()
  private broken = { file: new Set<number>(), video: new Set<number>() }
  private attempt = 0
  private gesture = -Infinity
  private wants = true
  private savedAt = 0
  private resumeAt = 0
  private api: Promise<void> | null = null
  private video: YouTubePlayer | null = null
  private videoIndex = -1
  private channel = 'BroadcastChannel' in window ? new BroadcastChannel(STORE) : null
  private heard = 0
  private counted = false
  private started = false
  private videoHost: HTMLElement | null = null
  state: PlayerState

  constructor(public tracks: Track[], private config: PlayerConfig) {
    let saved: { open?: boolean; wants?: boolean; time?: number; track?: number } = {}
    try {
      saved = JSON.parse(localStorage.getItem(STORE) ?? '{}') ?? {}
    } catch {}
    const find = (id: unknown) => tracks.findIndex((item) => item.id === id)
    const index = Math.max(0, find(saved.track) >= 0 ? find(saved.track) : find(config.startId))
    this.wants = saved.wants !== false
    this.resumeAt = find(saved.track) >= 0 ? Number(saved.time) || 0 : 0
    this.state = { index, playing: false, loading: false, unavailable: false, url: null, usingVideo: false, touched: false, open: saved.open !== false }
    this.state = { ...this.state, ...this.derive(index) }

    const { audio } = this
    audio.preload = 'metadata'
    audio.volume = clamp(config.volume)
    audio.addEventListener('playing', () => { if (!this.state.usingVideo) this.setPlaying(true) })
    audio.addEventListener('pause', () => { if (!this.state.usingVideo) this.setPlaying(false) })
    audio.addEventListener('waiting', () => { if (!this.state.usingVideo && !audio.paused) this.setPlaying(false, true) })
    audio.addEventListener('ended', this.next)
    audio.addEventListener('error', () => { if (audio.src) this.broken.file.add(this.state.index) })
    audio.addEventListener('loadedmetadata', () => { if (this.resumeAt && this.resumeAt < audio.duration) audio.currentTime = this.resumeAt; this.resumeAt = 0 })
    audio.addEventListener('timeupdate', () => { if (Math.abs(audio.currentTime - this.savedAt) > 4) this.save() })
    window.addEventListener('pagehide', this.save)
    window.setInterval(this.countListening, 1000)
    if (this.channel) this.channel.onmessage = () => { if (this.state.playing || this.state.loading) this.pause(false) }
    // Any other sound on the page stops the music.
    document.addEventListener('play', (event) => { if (event.target !== audio) this.pause(false) }, true)
  }

  /** Takes over songs that staff changed while this visit was open. The current song stays selected. */
  sync = (tracks: Track[]) => {
    if (JSON.stringify(tracks) === JSON.stringify(this.tracks)) return
    const id = this.track?.id
    const index = tracks.findIndex((item) => item.id === id)
    if (index < 0) this.pause(false)
    this.tracks = tracks
    this.broken = { file: new Set(), video: new Set() }
    this.update({ index: Math.max(0, index), ...this.derive(Math.max(0, index)) })
  }

  get track() { return this.tracks[this.state.index] }
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => void this.listeners.delete(listener) }
  snapshot = () => this.state
  /** The element that holds the official video. */
  attachVideo = (host: HTMLElement | null) => { this.videoHost = host }

  private update(change: Partial<PlayerState>) {
    this.state = { ...this.state, ...change }
    this.listeners.forEach((listener) => listener())
  }
  private canPlayFile(index: number) { return Boolean(this.tracks[index]?.src) && !this.broken.file.has(index) }
  private canPlayVideo(index: number) { return Boolean(this.tracks[index]?.youtubeId) && !this.broken.video.has(index) }
  private derive(index: number) {
    const id = this.tracks[index]?.youtubeId
    return {
      unavailable: !this.canPlayFile(index) && !this.canPlayVideo(index),
      url: id ? `https://www.youtube.com/watch?v=${id}` : (this.tracks[index]?.links[0]?.url ?? null),
    }
  }
  private setPlaying(playing: boolean, loading = false) {
    if (playing && !this.started) {
      this.started = true
      count('play_start', this.track?.title, this.state.usingVideo ? 'youtube' : 'file')
    }
    if (playing) this.channel?.postMessage('play')
    this.update({ playing, loading, ...this.derive(this.state.index) })
  }

  save = () => {
    if (!this.state.usingVideo && this.audio.currentTime) this.savedAt = this.audio.currentTime
    try {
      localStorage.setItem(STORE, JSON.stringify({ open: this.state.open, wants: this.wants, time: this.savedAt, track: this.track?.id }))
    } catch {}
  }

  /** Counts a listen after 30 seconds, or half of a shorter song, of actual playback. */
  private countListening = () => {
    if (!this.state.playing || this.counted) return
    const [minutes = 0, seconds = 0] = (this.track?.duration ?? '').split(':').map(Number)
    const enough = Math.min(30, (minutes * 60 + seconds) / 2 || 30)
    if (++this.heard < enough) return
    this.counted = true
    count('track_listen', this.track?.title, this.state.usingVideo ? 'youtube' : 'file')
  }

  private silence() {
    this.audio.pause()
    try { this.video?.pauseVideo() } catch {}
  }

  private select(index: number) {
    this.silence()
    this.heard = 0
    this.counted = false
    this.started = false
    this.savedAt = 0
    this.resumeAt = 0
    this.update({ index, playing: false, loading: false, usingVideo: false, ...this.derive(index) })
  }

  /** Opens the official video in a new tab, but only as a direct answer to a click. */
  private openOutside() {
    if (performance.now() - this.gesture > 3000 || !this.state.url) return
    window.open(this.state.url, '_blank', 'noopener')
  }

  play = async (index = this.state.index, byVisitor = true) => {
    if (!this.tracks[index]) return
    const attempt = ++this.attempt
    if (byVisitor) {
      this.gesture = performance.now()
      this.wants = true
      this.update({ touched: true, open: true })
    }
    if (index !== this.state.index) this.select(index)

    if (this.canPlayFile(index)) {
      const { audio } = this
      const source = this.tracks[index].src!
      if (audio.getAttribute('src') !== source) audio.src = source
      audio.volume = clamp(byVisitor ? this.config.songVolume : this.config.volume)
      this.update({ usingVideo: false })
      this.setPlaying(false, true)
      try {
        await audio.play()
        if (attempt === this.attempt) this.save()
        return
      } catch (error) {
        if (attempt !== this.attempt) return
        const name = (error as DOMException).name
        // The browser wants a click first. The recording itself is fine.
        if (name === 'NotAllowedError' || name === 'AbortError') return this.setPlaying(false)
        this.broken.file.add(index)
      }
    }
    if (!byVisitor) return this.setPlaying(false)
    if (this.canPlayVideo(index)) return this.playVideo(index, attempt)
    this.setPlaying(false)
    this.openOutside()
  }

  private loadApi() {
    this.api ??= new Promise<void>((resolve, reject) => {
      if (window.YT?.Player) return resolve()
      const previous = window.onYouTubeIframeAPIReady
      window.onYouTubeIframeAPIReady = () => { previous?.(); resolve() }
      const script = document.createElement('script')
      script.src = YOUTUBE_API
      script.onerror = () => reject(new Error('YouTube did not load'))
      document.head.append(script)
      window.setTimeout(() => reject(new Error('YouTube took too long')), 8000)
    })
    return this.api
  }

  private failVideo(index: number) {
    this.broken.video.add(index)
    this.update({ usingVideo: false })
    this.setPlaying(false)
    this.openOutside()
  }

  private async playVideo(index: number, attempt: number) {
    const id = this.tracks[index]!.youtubeId!
    this.update({ usingVideo: true })
    this.setPlaying(false, true)
    try {
      await this.loadApi()
    } catch {
      this.api = null
      if (attempt === this.attempt) this.failVideo(index)
      return
    }
    if (attempt !== this.attempt) return
    if (this.video) {
      try {
        if (this.videoIndex === index) this.video.playVideo()
        else this.video.loadVideoById(id)
        this.videoIndex = index
        return
      } catch {
        this.video = null
      }
    }
    if (!this.videoHost || !window.YT) return this.failVideo(index)
    const slot = document.createElement('div')
    this.videoHost.replaceChildren(slot)
    this.videoIndex = index
    this.video = new window.YT.Player(slot, {
      width: '100%', height: '100%', videoId: id, host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, rel: 0, origin: location.origin },
      events: {
        onReady: (event: YouTubeEvent) => { if (this.state.usingVideo && this.attempt === attempt) event.target.playVideo() },
        onStateChange: ({ data }: YouTubeEvent) => {
          if (!this.state.usingVideo) return
          if (data === 1) this.setPlaying(true)
          else if (data === 0) this.next()
          else if (data === 3) this.setPlaying(false, true)
          else this.setPlaying(false)
        },
        onError: () => { if (this.state.usingVideo) this.failVideo(this.state.index) },
      },
    })
  }

  private next = () => {
    if (this.state.touched && this.state.index < this.tracks.length - 1) void this.playNext()
    else this.setPlaying(false)
  }
  private playNext() {
    const before = this.gesture
    const result = this.play(this.state.index + 1)
    // Moving on by itself is not a click, so it must not open new tabs.
    this.gesture = before
    return result
  }

  pause = (byVisitor = true) => {
    this.attempt++
    if (byVisitor) this.wants = false
    this.silence()
    this.setPlaying(false)
    this.save()
  }
  toggle = (index = this.state.index) => {
    if (index === this.state.index && (this.state.playing || this.state.loading)) this.pause()
    else void this.play(index)
  }
  open = () => { this.update({ open: true }); this.save() }
  close = () => { this.pause(); this.update({ open: false }); this.save() }
  autoplay = () => { if (this.config.autoplay && this.state.open && this.wants && this.canPlayFile(this.state.index)) void this.play(this.state.index, false) }
}
