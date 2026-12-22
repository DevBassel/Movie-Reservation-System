import type { BufferedUpload } from 'src/common/storage/interfaces/buffered-upload.interface';

export const file: BufferedUpload = {
  fieldname: 'poster',
  originalname: 'test.jpeg',
  encoding: '7bit',
  mimetype: 'image/jpeg',
  size: 1234,
  buffer: Buffer.from([]),
};
