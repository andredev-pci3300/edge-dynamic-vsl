export interface DynamicData {
  pageTitle: string;
  headline: string;
  subheadline: string;
  vturbVideoId: string;
  vturbAccountId: string;
}

declare global {
  interface Window {
    __DYNAMIC_DATA__?: DynamicData;
  }
}
