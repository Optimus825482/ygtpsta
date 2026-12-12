declare module "archiver" {
  import { Transform } from "node:stream";

  export class Archiver extends Transform {
    file(filepath: string, data: { name: string }): void;
    finalize(): Promise<void>;
  }

  export class ZipArchive extends Archiver {
    constructor(options?: { zlib?: { level?: number } });
  }

  export class TarArchive extends Archiver {
    constructor(options?: Record<string, unknown>);
  }

  export class JsonArchive extends Archiver {
    constructor(options?: Record<string, unknown>);
  }
}
