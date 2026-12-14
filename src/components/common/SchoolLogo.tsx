import { useState } from 'react';

export function SchoolLogo({
  className = 'h-full w-full',
  alt = 'Logo SK Sri Pulai Perdana',
}: {
  className?: string;
  alt?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (!imgError) {
    return (
      <img
        src={`${import.meta.env.BASE_URL}assets/aistudio/Logo-SK-Sri-Pulai-Perdana-01_51d67197.jpg`}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} object-contain`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M32 4L56 12V31C56 45.8 45.7 55.6 32 60C18.3 55.6 8 45.8 8 31V12L32 4Z"
        fill="#0B3B2E"
        stroke="#C59B27"
        strokeWidth="2.5"
      />
      <path
        d="M32 13L35.4 19.6L42.6 19.6L37.5 24.7L39.6 31.4L32 27.6L24.4 31.4L26.5 24.7L21.4 19.6L28.6 19.6L32 13Z"
        fill="#E6C567"
      />
      <path
        d="M17 35C21.5 33.2 26.8 33.8 32 37.2C37.2 33.8 42.5 33.2 47 35V47.5C42.2 45.5 37 46.1 32 49.5C27 46.1 21.8 45.5 17 47.5V35Z"
        fill="#FFFFFF"
        stroke="#C59B27"
        strokeWidth="1.6"
      />
      <path d="M32 37.2V49.5" stroke="#0B3B2E" strokeWidth="1.6" />
    </svg>
  );
}
