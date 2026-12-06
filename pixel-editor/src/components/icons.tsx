type Props = {
  className?: string;
};

const EraserIcon = ({ className }: Props) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 14.25 13.5 5.25l5.25 5.25-9 9-5.25-5.25ZM9 9.75l5.25 5.25M9.75 19.5h10.5"
      />
    </svg>
  );
};

const BucketIcon = ({ className }: Props) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
      strokeWidth={1.5}
      stroke="currentColor"
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 9h12l-1.5 11.25H6L4.5 9ZM4.9 12h11.2M6.75 9V6.75a3.75 3.75 0 0 1 7.5 0V9M19.5 12.75s-1.5 1.83-1.5 3a1.5 1.5 0 0 0 3 0c0-1.17-1.5-3-1.5-3Z"
      />
    </svg>
  );
};

export { EraserIcon, BucketIcon };
