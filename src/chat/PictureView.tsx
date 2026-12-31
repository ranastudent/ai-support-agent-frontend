import { useEffect, useRef, useState } from 'react';

/** Loads a picture with the key of the chat or the login, so its address alone shows nothing. */
export function PictureView({ load, alt }: { load: () => Promise<Blob>; alt: string }) {
  const [address, setAddress] = useState<string | null>(null);
  const [gone, setGone] = useState(false);
  const loader = useRef(load);

  useEffect(() => {
    let left = false;
    let made: string | null = null;
    loader.current().then(
      (picture) => {
        if (left) return;
        made = URL.createObjectURL(picture);
        setAddress(made);
      },
      () => !left && setGone(true),
    );
    return () => {
      left = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, []);

  if (gone) return <p className="picture-gone">This picture is not available any more.</p>;
  return address ? (
    <a className="picture" href={address} target="_blank" rel="noreferrer">
      <img src={address} alt={alt} />
    </a>
  ) : (
    <span className="picture picture-loading" />
  );
}
