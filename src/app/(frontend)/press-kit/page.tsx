import type { Metadata } from 'next'
import Link from 'next/link'

import { SimplePage } from '@/components/layout/SimplePage'
import { getPressKit } from '@/services/press-kit'

export const metadata: Metadata = { alternates: { canonical: '/press-kit' }, title: 'Press kit', description: 'Biography, photographs, logos, songs and videos of Bagdhara for media and organizers.' }

export default async function PressKitPage() {
  const kit = await getPressKit()
  return (
    <SimplePage>
      <h1>Press kit</h1>
      {kit.intro && <p className="lede tw:!mt-4 tw:!max-w-2xl">{kit.intro}</p>}
      {(kit.biography || kit.biographyBn) && (
        <section className="tw:mt-14">
          <h2>Biography</h2>
          <div className="tw:mt-4 tw:grid tw:gap-10 tw:text-lg tw:leading-relaxed tw:md:grid-cols-2">
            {kit.biography && <p className="tw:whitespace-pre-line">{kit.biography}</p>}
            {kit.biographyBn && <p lang="bn" className="tw:whitespace-pre-line">{kit.biographyBn}</p>}
          </div>
        </section>
      )}
      {kit.photos.length > 0 && (
        <section className="tw:mt-14">
          <h2>Photographs</h2>
          <ul className="tw:mt-5 tw:grid tw:gap-6 tw:sm:grid-cols-2 tw:lg:grid-cols-3">
            {kit.photos.map((photo) => (
              <li key={photo.id}>
                <img src={photo.src} alt={photo.caption} loading="lazy" className="tw:aspect-[4/3] tw:w-full tw:object-cover" />
                <p className="tw:mt-2">{photo.caption}{photo.credit && `. Photo: ${photo.credit}`}</p>
                <a className="tw:inline-flex tw:min-h-11 tw:items-center" href={photo.original} download>Download<span className="sr">: {photo.caption}</span></a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {kit.logos.length > 0 && (
        <section className="tw:mt-14">
          <h2>Logos</h2>
          <ul className="tw:mt-5 tw:grid tw:gap-6 tw:sm:grid-cols-2 tw:lg:grid-cols-3">
            {kit.logos.map((logo) => (
              <li key={logo.id}>
                <img src={logo.src} alt={logo.title} loading="lazy" className="tw:aspect-[4/3] tw:w-full tw:bg-[#0f1d19] tw:object-contain tw:p-6" />
                <a className="tw:inline-flex tw:min-h-11 tw:items-center" href={logo.original} download>Download {logo.title}</a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="tw:mt-14 tw:grid tw:gap-12 tw:md:grid-cols-2">
        {kit.songs.length > 0 && (
          <section>
            <h2>Selected songs</h2>
            <ul className="goods">{kit.songs.map((song) => <li key={song.id}><span>{song.youtubeId ? <a href={`https://www.youtube.com/watch?v=${song.youtubeId}`} target="_blank" rel="noopener" className="tw:inline-flex tw:min-h-11 tw:items-center">{song.title}</a> : song.title}<small lang="bn">{song.titleBn}</small></span><time>{song.duration}</time></li>)}</ul>
          </section>
        )}
        {kit.videos.length > 0 && (
          <section>
            <h2>Live videos</h2>
            <ul className="goods">{kit.videos.map((video) => <li key={video.id}><span><a href={`https://www.youtube.com/watch?v=${video.youtubeId}`} target="_blank" rel="noopener" className="tw:inline-flex tw:min-h-11 tw:items-center">{video.title}</a><small lang="bn">{video.titleBn}</small></span><time>{video.duration}</time></li>)}</ul>
          </section>
        )}
      </div>
      {kit.coverage.length > 0 && (
        <section className="tw:mt-14">
          <h2>In the media</h2>
          <ul className="goods">{kit.coverage.map((item) => <li key={item.id}><span>{item.url ? <a href={item.url} target="_blank" rel="noopener" className="tw:inline-flex tw:min-h-11 tw:items-center">{item.title}</a> : item.title}<small>{item.publication}</small></span></li>)}</ul>
        </section>
      )}
      <section className="tw:mt-14">
        <h2>Booking</h2>
        <p className="tw:my-4 tw:text-lg">Send the date and the place, and the band will reply.</p>
        <Link className="btn" href="/#booking">Send a booking request</Link>
      </section>
    </SimplePage>
  )
}
