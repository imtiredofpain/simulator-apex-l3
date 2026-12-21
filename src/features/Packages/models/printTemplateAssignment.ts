type PrintTemplateFormValue = number | string | null | undefined;

function parsePrintTemplateId(value: PrintTemplateFormValue): number | null {
	if (value === null || value === undefined || value === '' || value === '__none__') return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function toCreatePackagePrintTemplateId(value: PrintTemplateFormValue): number | null {
	return parsePrintTemplateId(value);
}

export function toUpdatePackagePrintTemplateId(
	value: PrintTemplateFormValue,
	currentPrintTemplateId: number | null | undefined,
): number | null {
	const selectedPrintTemplateId = parsePrintTemplateId(value);

	if (selectedPrintTemplateId !== null) return selectedPrintTemplateId;
	if (currentPrintTemplateId === null || currentPrintTemplateId === undefined) return null;
	return selectedPrintTemplateId ?? 0;
}
