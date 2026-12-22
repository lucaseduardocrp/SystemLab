import { SetMetadata } from '@nestjs/common';

export const PUBLIC_KEY = 'systemlab:public';
/** The route answers without a signed-in user. */
export const Public = () => SetMetadata(PUBLIC_KEY, true);
