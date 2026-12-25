# Case media Storage (`case-media`)

The Supabase Storage bucket `case-media` holds case images, audio, and related
files. The bucket itself is managed on the remote project (migration
`20261222015256_create_case_media_storage_bucket`) and is **not** modelled in
Prisma. Do not change the bucket, its policies, or its data from this
repository without an explicit ops task.

## Official allowed MIME types

These are the MIME types the bucket is configured to accept:

| MIME type | Status |
| --- | --- |
| `image/jpeg` | Allowed |
| `image/png` | Allowed |
| `image/webp` | Allowed |
| `image/gif` | Allowed |
| `image/avif` | Allowed |
| `application/pdf` | Allowed |
| `audio/mpeg` | Allowed and in use (29 files as of the HEN-24 inventory) |
| `application/msword` | Allowed; **0 files** currently. Removal is optional |

`audio/mpeg` stays on the official list because production already stores MP3
objects under it. Dropping `application/msword` is optional housekeeping only
and must not be done as part of CI or app-code changes.
