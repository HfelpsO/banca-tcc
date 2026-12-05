import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  children: ReactNode;
}

export const Card = ({ title, children }: CardProps) => {
  return (
    <div className="card mb-4">
      <div className="card-body">
        {title && <h5 className="card-title mb-3">{title}</h5>}
        {children}
      </div>
    </div>
  );
};
