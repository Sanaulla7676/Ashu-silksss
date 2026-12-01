import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaUrl, mediaUrls, productImage, productPhotoCount, MIN_PRODUCT_PHOTOS, MAX_PRODUCT_PHOTOS } from '../src/utils.js';

test('reads the first image from the current array format', () => {
  assert.equal(mediaUrl({ media: [' https://cdn.example/a.jpg ', 'https://cdn.example/b.jpg'] }), 'https://cdn.example/a.jpg');
});

test('supports a legacy single URL string', () => {
  assert.deepEqual(mediaUrls({ media: 'https://cdn.example/a.jpg' }), ['https://cdn.example/a.jpg']);
});

test('supports newline-separated legacy URLs without splitting commas inside a URL', () => {
  assert.deepEqual(mediaUrls({ media: 'https://cdn.example/image/upload/c_limit,w_1200/a.jpg\nhttps://cdn.example/b.jpg' }), [
    'https://cdn.example/image/upload/c_limit,w_1200/a.jpg',
    'https://cdn.example/b.jpg',
  ]);
});

test('deduplicates repeated photos and Cloudinary transformations of the same asset', () => {
  assert.deepEqual(mediaUrls({ media: [
    'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/v1700000000/ashu-silks/products/a.jpg?version=1',
    'https://res.cloudinary.com/demo/image/upload/q_auto/v1700000000/ashu-silks/products/a.jpg',
    'https://cdn.example/saree.jpg',
    'https://cdn.example/saree.jpg',
  ] }), [
    'https://res.cloudinary.com/demo/image/upload/c_limit,w_1200/v1700000000/ashu-silks/products/a.jpg?version=1',
    'https://cdn.example/saree.jpg',
  ]);
});

test('returns no media for empty or invalid values', () => {
  assert.deepEqual(mediaUrls({ media: null }), []);
  assert.deepEqual(mediaUrls({ media: 4 }), []);
  assert.equal(mediaUrl({}), '');
});


test('optimizes original Cloudinary product URLs and preserves background treatment', () => {
  const result = productImage('https://res.cloudinary.com/demo/image/upload/v1700000000/ashu-silks/products/saree.jpg', 640);
  assert.match(result, /f_auto,q_auto:good,c_limit,w_640/);
  assert.match(result, /e_background_removal\/b_rgb:f9e6cb/);
  assert.match(result, /v1700000000\/ashu-silks\/products\/saree\.jpg/);
});

test('optimizes import photos without applying studio backdrop removal', () => {
  const result = productImage('https://res.cloudinary.com/demo/image/upload/v1700000000/ashu-silks/products/import-2026-08-31/saree.jpg', 480);
  assert.match(result, /f_auto,q_auto:good,c_limit,w_480/);
  assert.doesNotMatch(result, /e_background_removal/);
});

test('leaves non-Cloudinary assets unchanged', () => {
  assert.equal(productImage('https://cdn.example/saree.webp', 360), 'https://cdn.example/saree.webp');
});


test('product photo policy is minimum one and maximum nine', () => {
  assert.equal(MIN_PRODUCT_PHOTOS, 1);
  assert.equal(MAX_PRODUCT_PHOTOS, 9);
  assert.equal(productPhotoCount({ media: [] }), 0);
  assert.equal(productPhotoCount({ media: ['https://cdn.example/one.jpg'] }), 1);
  assert.equal(productPhotoCount({ media: Array.from({ length: 9 }, (_, i) => 'https://cdn.example/' + i + '.jpg') }), 9);
  assert.equal(productPhotoCount({ media: Array.from({ length: 10 }, (_, i) => 'https://cdn.example/' + i + '.jpg') }), 10);
});

test('builds a responsive srcset for Cloudinary photos, capped at the requested width', async () => {
  const { productImageSrcSet } = await import('../src/utils.js');
  const srcset = productImageSrcSet('https://res.cloudinary.com/demo/image/upload/v1700000000/ashu-silks/products/saree.jpg', 720);
  assert.match(srcset, /w_480\/.* 480w/);
  assert.match(srcset, /w_720\/.* 720w$/);
  assert.doesNotMatch(srcset, /1200w/);
});

test('skips srcset for non-Cloudinary or already-transformed photos', async () => {
  const { productImageSrcSet } = await import('../src/utils.js');
  assert.equal(productImageSrcSet('https://cdn.example/saree.webp'), undefined);
  assert.equal(productImageSrcSet('https://res.cloudinary.com/demo/image/upload/c_fill,w_500/v1700000000/a.jpg'), undefined);
});

test('retry URL adds a cache-busting parameter only on retries', async () => {
  const { retryImageUrl } = await import('../src/utils.js');
  assert.equal(retryImageUrl('https://x/a.jpg', 0), 'https://x/a.jpg');
  assert.equal(retryImageUrl('https://x/a.jpg', 1), 'https://x/a.jpg?r=1');
  assert.equal(retryImageUrl('https://x/a.jpg?v=2', 2), 'https://x/a.jpg?v=2&r=2');
});

test('plain fallback skips the background-removal treatment', async () => {
  const { productImage } = await import('../src/utils.js');
  const u = 'https://res.cloudinary.com/demo/image/upload/v1700000000/ashu-silks/products/saree.jpg';
  assert.match(productImage(u, 1200), /e_background_removal/);
  assert.doesNotMatch(productImage(u, 1200, { plain: true }), /e_background_removal/);
});
