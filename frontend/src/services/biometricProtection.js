export function protectDescriptor(descriptor) {
    const protectedTemplate = [];

    for (let i = 0; i < descriptor.length; i++) {
        // simple cancelable transform
        const value = descriptor[i] * 1000;
        protectedTemplate.push(Math.round(value));
    }

    return protectedTemplate;
}
