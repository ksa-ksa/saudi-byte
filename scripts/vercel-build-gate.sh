#!/bin/sh
case "$VERCEL_ENV:$VERCEL_GIT_COMMIT_REF" in
  production:saudi-99-new-design)
    case "$VERCEL_PROJECT_ID:$VERCEL_PROJECT_PRODUCTION_URL" in
      prj_iiJrueAjdykgCWjDiSLVZlDOxOzX:*|*:saudi-byte.vercel.app|*:saudi-byte-saudi-byte.vercel.app) exit 1 ;;
    esac
    ;;
  preview:saudi-99-new-design)
    case "$VERCEL_PROJECT_ID:$VERCEL_BRANCH_URL:$VERCEL_PROJECT_PRODUCTION_URL" in
      prj_OpZrwSqHgUWt43s3Q28lTxvNkP8i:*|*:saudi-99-new-git-saudi-99-new-design-saudi-byte.vercel.app:*|*:saudi-99-new-saudi-byte.vercel.app) exit 1 ;;
    esac
    ;;
esac
exit 0
