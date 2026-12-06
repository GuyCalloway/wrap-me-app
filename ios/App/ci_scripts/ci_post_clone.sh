#!/bin/zsh
set -e
set -x

export HOMEBREW_NO_AUTO_UPDATE=1
export HOMEBREW_NO_INSTALL_CLEANUP=1
brew install node

cd "$CI_PRIMARY_REPOSITORY_PATH"

npm install

npx cap sync ios

cd ios/App
pod install
