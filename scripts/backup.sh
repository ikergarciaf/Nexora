#!/bin/sh
# Backup PostgreSQL — ejecutar desde cron o manualmente
# Uso: PGPASSWORD=xxx PGUSER=nexora PGHOST=db PGDATABASE=nexora sh scripts/backup.sh

BACKUP_DIR="${BACKUP_DIR:-./backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
FILENAME="${BACKUP_DIR}/nexora_${TIMESTAMP}.dump"
RETENTION_DAYS="${RETENTION_DAYS:-30}"

pg_dump -Fc -f "$FILENAME"
echo "Backup creado: $FILENAME ($(stat -c%s "$FILENAME" 2>/dev/null || echo 0) bytes)"

# Limpiar backups antiguos
find "$BACKUP_DIR" -name "nexora_*.dump" -mtime +"$RETENTION_DAYS" -delete
echo "Backups anteriores a $RETENTION_DAYS días eliminados"
