package site.lin4cre.foodscope.core

enum class BarcodeFormat {
    EAN_13,
    EAN_8,
    UPC_A,
    UPC_E,
    GTIN_14,
    UNKNOWN,
}

data class BarcodeValidationResult(
    val valid: Boolean,
    val raw: String,
    val normalized: String,
    val format: BarcodeFormat,
    val checkDigitValid: Boolean,
    val error: String? = null,
)

object BarcodeUtils {
    private val DIGITS_ONLY_REGEX = Regex("^\\d+$")

    fun computeGtinCheckDigit(digitsWithoutCheck: String): Int {
        val reversed = digitsWithoutCheck.reversed()
        var sum = 0
        for (i in reversed.indices) {
            val digit = reversed[i].digitToInt()
            sum += if (i % 2 == 0) digit * 3 else digit
        }
        val mod = sum % 10
        return if (mod == 0) 0 else 10 - mod
    }

    fun isValidGtinCheckDigit(digits: String): Boolean {
        if (!DIGITS_ONLY_REGEX.matches(digits) || digits.length < 2) return false
        val body = digits.dropLast(1)
        val check = digits.last().digitToInt()
        return computeGtinCheckDigit(body) == check
    }

    fun expandUpcEToUpcA(upce: String): String? {
        if (upce.length != 8 || !DIGITS_ONLY_REGEX.matches(upce)) return null
        val numberSystem = upce[0]
        if (numberSystem != '0' && numberSystem != '1') return null
        val d1 = upce[1]
        val d2 = upce[2]
        val d3 = upce[3]
        val d4 = upce[4]
        val d5 = upce[5]
        val d6 = upce[6]
        val check = upce[7]

        val manufacturer: String
        val item: String
        when (d6) {
            '0', '1', '2' -> {
                manufacturer = "$d1$d2${d6}00"
                item = "00$d3$d4$d5"
            }
            '3' -> {
                manufacturer = "$d1$d2${d3}00"
                item = "000$d4$d5"
            }
            '4' -> {
                manufacturer = "$d1$d2$d3${d4}0"
                item = "0000$d5"
            }
            else -> {
                manufacturer = "$d1$d2$d3$d4$d5"
                item = "0000$d6"
            }
        }
        return "$numberSystem$manufacturer$item$check"
    }

    fun validateAndNormalizeBarcode(input: String): BarcodeValidationResult {
        val digitsOnly = input.trim().replace(Regex("\\s+"), "")
        if (!DIGITS_ONLY_REGEX.matches(digitsOnly)) {
            return BarcodeValidationResult(
                valid = false,
                raw = input,
                normalized = "",
                format = BarcodeFormat.UNKNOWN,
                checkDigitValid = false,
                error = "Barcode must contain digits only.",
            )
        }

        if (digitsOnly.length !in setOf(8, 12, 13, 14)) {
            return BarcodeValidationResult(
                valid = false,
                raw = input,
                normalized = digitsOnly,
                format = BarcodeFormat.UNKNOWN,
                checkDigitValid = false,
                error = "Barcode must be 8, 12, 13, or 14 digits (EAN-8, UPC-E, UPC-A, EAN-13, or GTIN-14).",
            )
        }

        if (digitsOnly.length == 8) {
            if (isValidGtinCheckDigit(digitsOnly)) {
                return BarcodeValidationResult(
                    valid = true,
                    raw = input,
                    normalized = digitsOnly,
                    format = BarcodeFormat.EAN_8,
                    checkDigitValid = true,
                )
            }
            val expanded = expandUpcEToUpcA(digitsOnly)
            if (expanded != null && isValidGtinCheckDigit(expanded)) {
                return BarcodeValidationResult(
                    valid = true,
                    raw = input,
                    normalized = "0$expanded",
                    format = BarcodeFormat.UPC_E,
                    checkDigitValid = true,
                )
            }
            return BarcodeValidationResult(
                valid = false,
                raw = input,
                normalized = digitsOnly,
                format = BarcodeFormat.EAN_8,
                checkDigitValid = false,
                error = "Invalid EAN-8 / UPC-E check digit.",
            )
        }

        val checkValid = isValidGtinCheckDigit(digitsOnly)
        val format = when (digitsOnly.length) {
            12 -> BarcodeFormat.UPC_A
            13 -> BarcodeFormat.EAN_13
            14 -> BarcodeFormat.GTIN_14
            else -> BarcodeFormat.UNKNOWN
        }

        return BarcodeValidationResult(
            valid = checkValid,
            raw = input,
            normalized = digitsOnly,
            format = format,
            checkDigitValid = checkValid,
            error = if (checkValid) null else "Invalid ${format.name} check digit.",
        )
    }
}
