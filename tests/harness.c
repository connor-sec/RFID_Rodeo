/* A small driver around the Wiegand packer of Proxmark3 (RfidResearchGroup/proxmark3, GPL-3.0), for gen-vectors.js and fuzz.js.
   Nothing here is part of the page. Build it next to a Proxmark3 checkout:

     PM3=/path/to/proxmark3
     gcc -w -O1 -I$PM3/client/src -I$PM3/common -I$PM3/include -o harness harness.c \
         $PM3/client/src/wiegand_formatutils.c $PM3/common/bitstream.c $PM3/common/commonutil.c -lm

     harness list                          name, bits, flags (fc cn il oem parity), largest fc, cn, il, oem
     harness pack <name> <fc> <cn> <il> <oem>
     harness                               reads "<name> <fc> <cn> <il> <oem>" lines, writes one frame a line */
#include <stdio.h>
#include <string.h>
#include <strings.h>
#include <math.h>
#include "wiegand_formats.c"

/* Client functions that the packer links to but does not need here. */
session_arg_t g_session;
void PrintAndLogEx(logLevel_t level, const char *fmt, ...) {}
void binstr_2_bytes(uint8_t *target, size_t *targetlen, const char *src) {}
int binstring_to_u96(uint32_t *hi2, uint32_t *hi, uint32_t *lo, const char *str) { return 0; }
void bytes_2_binstr(char *target, const uint8_t *source, size_t sourcelen) {}
char *sprint_hex_inrow(const uint8_t *data, const size_t len) { return ""; }
char *str_dup(const char *src) { return 0; }
void str_lower(char *s) {}

static int find(const char *name) {
    for (int i = 0; FormatTable[i].Name; i++) {
        if (!strcasecmp(FormatTable[i].Name, name)) return i;
    }
    return -1;
}

static int pack(const char *name, unsigned long long fc, unsigned long long cn, unsigned long long il, unsigned long long oem, char *out) {
    int i = find(name);
    if (i < 0) return 0;
    wiegand_card_t card;
    wiegand_message_t msg;
    memset(&card, 0, sizeof(card));
    card.FacilityCode = fc;
    card.CardNumber = cn;
    card.IssueLevel = il;
    card.OEM = oem;
    if (!HIDPack(i, &card, &msg, false)) return 0;
    for (int b = 0; b < msg.Length; b++) out[b] = get_bit_by_position(&msg, b) ? '1' : '0';
    out[msg.Length] = 0;
    return msg.Length;
}

int main(int argc, char **argv) {
    char name[32], out[128];
    unsigned long long fc, cn, il, oem;
    if (argc > 1 && !strcmp(argv[1], "list")) {
        for (int i = 0; FormatTable[i].Name; i++) {
            cardformatdescriptor_t f = FormatTable[i].Fields;
            printf("%s\t%u\t%d%d%d%d%d\t%u\t%llu\t%u\t%u\n", FormatTable[i].Name, FormatTable[i].Bits,
                   f.hasFacilityCode, f.hasCardNumber, f.hasIssueLevel, f.hasOEMCode, f.hasParity,
                   f.MaxFC, (unsigned long long)f.MaxCN, f.MaxIL, f.MaxOEM);
        }
        return 0;
    }
    if (argc == 7 && !strcmp(argv[1], "pack")) {
        int n = pack(argv[2], strtoull(argv[3], 0, 10), strtoull(argv[4], 0, 10), strtoull(argv[5], 0, 10), strtoull(argv[6], 0, 10), out);
        if (!n) { printf("REJECT\n"); return 1; }
        printf("OK %s %d %s\n", argv[2], n, out);
        return 0;
    }
    while (scanf("%31s %llu %llu %llu %llu", name, &fc, &cn, &il, &oem) == 5) {
        printf("%s\n", pack(name, fc, cn, il, oem, out) ? out : "REJECT");
    }
    return 0;
}
