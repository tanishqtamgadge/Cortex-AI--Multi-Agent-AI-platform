export const toAgentError = (state, error, fallback) => ({
    ...state,
    aiResponse: error?.data?.message || fallback,
    errorStatus: Number.isInteger(error?.status) ? error.status : 500
})
