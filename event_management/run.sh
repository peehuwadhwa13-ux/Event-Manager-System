#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
mkdir -p build data
g++ -std=c++17 -O2 -Wall -Wextra src/*.cpp -o build/dashboard
exec ./build/dashboard
