import type { LoaderFunctionArgs } from 'react-router';
import { default as IndexRoute } from './_index';

export async function loader(args: LoaderFunctionArgs) {
  return { id: args.params.id };
}

export default IndexRoute;
