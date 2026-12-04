declare module 'framer-motion' {
  import type * as React from 'react';

  export type Variants = Record<string, any>;
  export type Transition = Record<string, any>;

  export const motion: Record<string, React.ComponentType<any>> & {
    div: React.ComponentType<any>;
    span: React.ComponentType<any>;
    header: React.ComponentType<any>;
    section: React.ComponentType<any>;
    button: React.ComponentType<any>;
    p: React.ComponentType<any>;
    h1: React.ComponentType<any>;
    h2: React.ComponentType<any>;
    h3: React.ComponentType<any>;
    ul: React.ComponentType<any>;
    li: React.ComponentType<any>;
  };

  export const AnimatePresence: React.ComponentType<any>;
}
