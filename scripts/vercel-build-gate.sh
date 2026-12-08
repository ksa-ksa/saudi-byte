#!/bin/sh
case "$VERCEL_ENV:$VERCEL_GIT_COMMIT_REF:$VERCEL_URL" in
  preview:saudi-99-new-design:saudi-99-new-*-saudi-byte.vercel.app) exit 1 ;;
esac
exit 0
