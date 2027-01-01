import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rspack } from '@rspack/core';
import { ReactRefreshRspackPlugin } from '@rspack/plugin-react-refresh';
import dotenv from 'dotenv';
import { TsCheckerRspackPlugin } from 'ts-checker-rspack-plugin';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_URL = process.env.API_URL || 'http://localhost:30400/api';
const PORT = Number(process.env.PORT || 30401);

/**
 * @see https://rspack.rs/config/
 * @param {{ analyzer?: boolean }} [env]
 * @returns {import('@rspack/core').Configuration}
 */
export default (env = {}) => {
  const { analyzer } = env;

  const isDev = process.env.NODE_ENV === 'development';
  const isProd = process.env.NODE_ENV === 'production';

  /** @type {import('@rspack/core').Plugins} */
  const plugins = [
    new rspack.HtmlRspackPlugin({
      template: path.resolve(__dirname, 'public', 'index.html'),
      favicon: path.resolve(__dirname, 'public', 'favicon.ico'),
    }),
    new rspack.CopyRspackPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'public', 'default-avatar.svg'),
          to: 'default-avatar.svg',
        },
      ],
    }),
    new rspack.DefinePlugin({
      __NODE_ENV__: JSON.stringify(process.env.NODE_ENV),
      __API_URL__: JSON.stringify(API_URL),
    }),
  ];

  if (isDev) {
    plugins.push(new rspack.ProgressPlugin());
    plugins.push(
      new TsCheckerRspackPlugin({
        issue: {
          exclude: [{ file: '**/src/shared/api/generated/**' }],
        },
      }),
    );
    plugins.push(new ReactRefreshRspackPlugin({ overlay: false }));
  }

  /** @type {import('@rspack/core').DevServer | undefined} */
  let devServer;
  if (isDev) {
    devServer = {
      port: PORT,
      historyApiFallback: true,
      hot: true,
      static: { directory: path.resolve(__dirname, 'public') },
      client: { overlay: false },
    };
  }

  return {
    mode: isProd ? 'production' : 'development',
    // Rspack 2 enables lazyCompilation in dev by default; its proxy interrupts React Router lazy route/action loads.
    lazyCompilation: false,
    entry: path.resolve(__dirname, 'src', 'app', 'index.tsx'),
    output: {
      path: path.resolve(__dirname, 'build'),
      filename: '[name].[contenthash].js',
      chunkFilename: analyzer ? '[name].js' : undefined,
      cssFilename: 'css/[name].[contenthash:8].css',
      cssChunkFilename: 'css/[name].[contenthash:8].css',
      clean: true,
      publicPath: '/',
    },
    plugins,
    stats: analyzer
      ? {
          assets: true,
          assetsSort: '!size',
          chunks: true,
          chunkModules: true,
          modules: true,
          modulesSort: '!size',
          modulesSpace: 50,
          timings: true,
        }
      : isProd
        ? 'summary'
        : 'normal',
    module: {
      rules: [
        {
          test: /\.(png|jpg|jpeg|gif)$/i,
          type: 'asset/resource',
        },
        {
          test: /\.module\.css$/i,
          type: 'css/module',
          generator: {
            localIdentName: isDev ? '[path][name]__[local]' : '[hash:8]',
          },
        },
        {
          test: /\.css$/i,
          exclude: /\.module\.css$/i,
          type: 'css',
        },
        {
          test: /\.tsx?$/,
          exclude: /node_modules/,
          loader: 'builtin:swc-loader',
          /** @type {import('@rspack/core').SwcLoaderOptions} */
          options: {
            jsc: {
              parser: {
                syntax: 'typescript',
                tsx: true,
              },
              transform: {
                react: {
                  runtime: 'automatic',
                  development: isDev,
                  refresh: isDev,
                },
              },
            },
          },
        },
      ],
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.js'],
      alias: {
        '~app': path.resolve(__dirname, 'src', 'app'),
        '~pages': path.resolve(__dirname, 'src', 'pages'),
        '~shared': path.resolve(__dirname, 'src', 'shared'),
      },
    },
    devtool: isDev ? 'source-map' : false,
    devServer,
    performance: isProd
      ? {
          hints: 'warning',
          maxEntrypointSize: 400000,
          maxAssetSize: 250000,
        }
      : false,
    optimization: {
      chunkIds: analyzer ? 'named' : undefined,
      minimizer: isProd
        ? [new rspack.SwcJsMinimizerRspackPlugin(), new rspack.LightningCssMinimizerRspackPlugin()]
        : undefined,
      splitChunks: {
        chunks: 'all',
        cacheGroups: {
          reactVendor: {
            test: /[\\/]node_modules[\\/](react|react-dom)[\\/]/,
            name: 'react-vendor',
            chunks: 'all',
            priority: 50,
            enforce: true,
          },
          routerVendor: {
            test: /[\\/]node_modules[\\/]react-router[\\/]/,
            name: 'router-vendor',
            chunks: 'all',
            priority: 45,
            enforce: true,
          },
          tanstackVendor: {
            test: /[\\/]node_modules[\\/]@tanstack[\\/]/,
            name: 'tanstack-vendor',
            chunks: 'all',
            priority: 40,
            enforce: true,
          },
          zodVendor: {
            test: /[\\/]node_modules[\\/]zod[\\/]/,
            name: 'zod-vendor',
            chunks: 'async',
            priority: 30,
            enforce: true,
          },
        },
      },
      runtimeChunk: 'single',
    },
  };
};
