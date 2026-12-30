declare module '*.module.css' {
  const classes: { [key: string]: string };
  export = classes;
}

declare module '*.css' {
  const content: { [key: string]: string };
  export default content;
}

declare module '*.png';
declare module '*.jpg';
declare module '*.jpeg';

declare const __NODE_ENV__: 'production' | 'development';
declare const __API_URL__: string;
