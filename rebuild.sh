#!/bin/sh
# 周公解梦 - 构建脚本
cd /home/LYHM/meng-dev

case "$1" in
  backend)
    echo "No separate backend for this project"
    ;;
  frontend)
    echo "Building frontend..."
    npx next build
    ;;
  restart)
    echo "Restarting..."
    pkill -f 'next start -p 8100' 2>/dev/null
    sleep 1
    /home/LYHM/meng-dev/start.sh &
    echo "Started on port 8100"
    ;;
  *)
    echo "Building frontend..."
    npx next build
    echo "Restarting..."
    pkill -f 'next start -p 8100' 2>/dev/null
    sleep 1
    /home/LYHM/meng-dev/start.sh &
    echo "Build complete, started on port 8100"
    ;;
esac
