import '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    surface: {
      elevated: string;
    };
    border: {
      subtle: string;
      strong: string;
    };
    status: {
      active: string;
      success: string;
      warning: string;
      error: string;
      idle: string;
      info: string;
    };
  }

  interface PaletteOptions {
    surface?: {
      elevated: string;
    };
    border?: {
      subtle: string;
      strong: string;
    };
    status?: {
      active: string;
      success: string;
      warning: string;
      error: string;
      idle: string;
      info: string;
    };
  }

  interface Theme {
    custom: {
      fontMono: string;
      radii: {
        sm: number;
        md: number;
        panel: number;
        pill: number;
      };
      layout: {
        activityBarWidth: number;
        sidebarMinWidth: number;
        sidebarMaxWidth: number;
        sidebarDefaultWidth: number;
        topBarHeight: number;
        statusBarHeight: number;
        drawerMinHeight: number;
        drawerMaxHeight: number;
        drawerDefaultHeight: number;
        panelGap: number;
      };
    };
  }

  interface ThemeOptions {
    custom?: Theme['custom'];
  }
}
