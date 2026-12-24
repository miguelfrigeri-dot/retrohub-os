# π² dias na floresta - protótipo de viabilidade (Wii / Dolphin)
# Compila com devkitPPC + libogc (imagem Docker devkitpro/devkitppc).
ifeq ($(strip $(DEVKITPPC)),)
$(error Defina DEVKITPPC (use a imagem devkitpro/devkitppc))
endif
DEVKITPRO ?= /opt/devkitpro
CC      := $(DEVKITPPC)/bin/powerpc-eabi-gcc
ELF2DOL := $(DEVKITPRO)/tools/bin/elf2dol
TARGET  := pi2-dias-na-floresta
SRC     := $(wildcard source/*.c)
CFLAGS  := -O2 -Wall -Wextra -mrvl -mcpu=750 -meabi -mhard-float -I$(DEVKITPRO)/libogc/include
LDFLAGS := -mrvl -mcpu=750 -meabi -mhard-float -L$(DEVKITPRO)/libogc/lib/wii
LIBS    := -lwiiuse -lbte -logc -lm

all: $(TARGET).dol
$(TARGET).elf: $(SRC)
	$(CC) $(CFLAGS) $(SRC) $(LDFLAGS) $(LIBS) -o $@
$(TARGET).dol: $(TARGET).elf
	$(ELF2DOL) $< $@
clean:
	rm -f *.elf *.dol
.PHONY: all clean
