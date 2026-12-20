CC ?= gcc
CFLAGS ?= -O3 -std=c11 -fPIC -Wall -Wextra -Werror
LDFLAGS ?= -shared -lm

BUILD_DIR = build
TARGET = $(BUILD_DIR)/libvespa_engine.so
SRCS = src/model6.c src/fitness.c

all: $(TARGET)

$(TARGET): $(SRCS) include/vespa_engine.h src/rng.h
	mkdir -p $(BUILD_DIR)
	$(CC) $(CFLAGS) -Iinclude $(SRCS) -o $(TARGET) $(LDFLAGS)

clean:
	rm -rf $(BUILD_DIR)

.PHONY: all clean
