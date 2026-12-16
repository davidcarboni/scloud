import { expect } from 'chai';
import { afterEach, beforeEach, describe, it } from 'mocha';
import { ListObjectsV2CommandInput, S3Client } from '@aws-sdk/client-s3';
import { listObjectsPage } from '../src/s3';

describe('listObjectsPage', () => {
  const originalSend = S3Client.prototype.send;
  let sent: ListObjectsV2CommandInput[];
  let reply: { Contents?: { Key?: string; Size?: number; }[]; IsTruncated?: boolean; };

  beforeEach(() => {
    sent = [];
    reply = {};
    S3Client.prototype.send = (async (command: { input: ListObjectsV2CommandInput; }) => {
      sent.push(command.input);
      return reply;
    }) as typeof S3Client.prototype.send;
  });

  afterEach(() => {
    S3Client.prototype.send = originalSend;
  });

  it('Should pass the bucket, prefix, limit and start key to S3', async () => {
    await listObjectsPage('bucket', 'user/', 10, 'user/a.jpg');
    expect(sent[0]).to.deep.include({ Bucket: 'bucket', Prefix: 'user/', MaxKeys: 10, StartAfter: 'user/a.jpg' });
  });

  it('Should return keys and sizes, skipping entries without a key', async () => {
    reply = { Contents: [{ Key: 'a', Size: 5 }, { Size: 1 }, { Key: 'b' }], IsTruncated: true };
    expect(await listObjectsPage('bucket')).to.deep.equal({ objects: [{ key: 'a', size: 5 }, { key: 'b', size: 0 }], more: true });
  });

  it('Should say there are no more when S3 says so', async () => {
    expect(await listObjectsPage('bucket')).to.deep.equal({ objects: [], more: false });
  });
});
