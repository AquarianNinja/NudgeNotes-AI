#!/usr/bin/env bash
# Build, test, and snapshot the Nudge Notes iPhone app.
# Adapted from BAMA's new-mac-app build.sh for iOS (simulator).
#
#   ./build.sh build   generate the project and build for the iPhone simulator
#   ./build.sh test    run the Swift Testing suite on the simulator
#   ./build.sh snap    render every page in light and dark mode into build/snapshots
#   ./build.sh open    open the generated project in Xcode
set -euo pipefail

cd "$(dirname "$0")"
APP_NAME="NudgeNotes"
BUNDLE_ID="com.nudgenotes.mobile"
DEVICE="iPhone 16"
DERIVED="build/DerivedData"
SNAP_DIR="build/snapshots"

command -v xcodegen >/dev/null 2>&1 || {
  echo "xcodegen is required: brew install xcodegen" >&2
  exit 1
}

generate() {
  xcodegen generate
}

sim() {
  xcrun simctl list devices | grep -q "$DEVICE (" || DEVICE="$(xcrun simctl list devices available | grep -m1 -oE 'iPhone [^(]+' | sed 's/ $//')"
  echo "Using simulator: $DEVICE"
}

case "${1:-build}" in
  build)
    generate
    xcodebuild -project "$APP_NAME.xcodeproj" -scheme "$APP_NAME" \
      -destination "platform=iOS Simulator,name=$DEVICE" \
      -derivedDataPath "$DERIVED" build
    ;;
  test)
    generate
    xcodebuild -project "$APP_NAME.xcodeproj" -scheme "$APP_NAME" \
      -destination "platform=iOS Simulator,name=$DEVICE" \
      -derivedDataPath "$DERIVED" test
    ;;
  open)
    generate
    open "$APP_NAME.xcodeproj"
    ;;
  snap)
    generate
    sim
    BOOTED="$(xcrun simctl list devices | grep "$DEVICE (" | grep -m1 -oE '[0-9A-F-]{36}')"
    xcrun simctl bootstatus "$BOOTED" -b
    APP_PATH="$DERIVED/Build/Products/Debug-iphonesimulator/$APP_NAME.app"
    xcodebuild -project "$APP_NAME.xcodeproj" -scheme "$APP_NAME" \
      -destination "platform=iOS Simulator,name=$DEVICE" \
      -derivedDataPath "$DERIVED" build
    xcrun simctl install "$BOOTED" "$APP_PATH"
    mkdir -p "$SNAP_DIR"
    for PAGE in 01-home 02-meetings 03-meeting-detail 05-record 06-action-center 07-settings 08-search 09-diary 10-processing 11-chat; do
      for SCHEME in light dark; do
        echo "Snapshot $PAGE ($SCHEME)"
        SIMCTL_CHILD_SNAPSHOT_PAGE="$PAGE" SIMCTL_CHILD_SNAPSHOT_SCHEME="$SCHEME" \
          xcrun simctl launch "$BOOTED" "$BUNDLE_ID"
        sleep 3
        xcrun simctl terminate "$BOOTED" "$BUNDLE_ID" 2>/dev/null || true
        CONTAINER="$(xcrun simctl get_app_container "$BOOTED" "$BUNDLE_ID" data)"
        cp "$CONTAINER/Documents/snapshots/$PAGE-$SCHEME.png" "$SNAP_DIR/" 2>/dev/null \
          || echo "  missing: $PAGE-$SCHEME.png (app did not render)"
      done
    done
    echo "Snapshots in $SNAP_DIR"
    ;;
  *)
    echo "usage: ./build.sh build|test|snap|open" >&2
    exit 1
    ;;
esac
