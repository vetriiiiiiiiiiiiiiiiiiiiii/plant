import { ContourArt } from '@/components/graphics/Art';

export default function NotFound() {
  return (
    <main id="main" className="page-hero">
      <div className="art-bg"><ContourArt seed={404} /></div>
      <div className="wrap">
        <span className="eyebrow">404</span>
        <h1 className="display" style={{ marginTop: 24 }}>This field is still fallow.</h1>
        <p className="lede" style={{ marginTop: 24 }}>
          <a className="link" href="/">Return home</a>
        </p>
      </div>
    </main>
  );
}
