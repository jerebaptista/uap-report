declare module "react-simple-maps" {
  import type { ComponentType, ReactNode } from "react";

  export const ComposableMap: ComponentType<{
    projection?: string;
    projectionConfig?: { scale?: number; center?: [number, number] };
    style?: React.CSSProperties;
    children?: ReactNode;
  }>;

  export const Geographies: ComponentType<{
    geography: string | object;
    children: (props: {
      geographies: Array<{ id: string; properties?: { nome?: string } }>;
    }) => ReactNode;
  }>;

  export const Geography: ComponentType<{
    geography: object;
    fill?: string;
    fillOpacity?: number;
    stroke?: string;
    strokeWidth?: number;
    onMouseEnter?: (evt: React.MouseEvent) => void;
    onMouseMove?: (evt: React.MouseEvent) => void;
    onMouseLeave?: () => void;
    style?: { default?: object; hover?: object; pressed?: object };
  }>;
}
