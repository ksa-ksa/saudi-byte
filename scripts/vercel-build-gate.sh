#!/bin/sh

case "$VERCEL_ENV:$VERCEL_GIT_COMMIT_REF" in
  production:*|*:signature-edition-20261202|*:fix/scan-saudi-live-20261204) exit 1 ;;
  preview:nexus/edition-preview|preview:nexus/reference-preview)
    case "$VERCEL_PROJECT_ID:$VERCEL_URL" in
      prj_lCCtUkF03hVu0twKTGWVOvz26Gd0:*|*:saudi-99-preview-*-saudi-byte.vercel.app) exit 1 ;;
    esac ;;
esac
exit 0
