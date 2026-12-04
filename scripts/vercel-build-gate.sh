#!/bin/sh

case "$VERCEL_ENV:$VERCEL_GIT_COMMIT_REF" in
  production:*|*:signature-edition-20261202|*:fix/scan-saudi-live-20261204) exit 1 ;;
  preview:nexus/edition-preview)
    case "$VERCEL_PROJECT_ID:$VERCEL_URL" in
      prj_iiJrueAjdykgCWjDiSLVZlDOxOzX:*|*:saudi-byte-*-saudi-byte.vercel.app) exit 1 ;;
    esac ;;
esac
exit 0
