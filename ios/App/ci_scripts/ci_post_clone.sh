#!/bin/zsh
set -e
set -x

brew install node

cd "$CI_PRIMARY_REPOSITORY_PATH"

npm install

npx cap sync ios

cd ios/App
pod install
