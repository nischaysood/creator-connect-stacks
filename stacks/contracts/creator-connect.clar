
;; Creator Connect Escrow Contract
;; Re-implemented in Clarity for the x402 Stacks Challenge

(define-constant ERR_NOT_OWNER (err u100))
(define-constant ERR_NOT_VERIFIER (err u101))
(define-constant ERR_CAMPAIGN_NOT_ACTIVE (err u102))
(define-constant ERR_ALREADY_ENROLLED (err u103))
(define-constant ERR_NOT_ENROLLED (err u104))
(define-constant ERR_INSUFFICIENT_FUNDS (err u105))

(define-data-var contract-owner principal tx-sender)
(define-data-var verifier-agent principal tx-sender)
(define-data-var next-campaign-id uint u0)

(define-map campaigns
    uint
    {
        brand: principal,
        reward-per-creator: uint,
        max-creators: uint,
        total-deposited: uint,
        total-paid: uint,
        is-active: bool,
        deadline: uint
    }
)

(define-map enrollments
    { campaign-id: uint, creator: principal }
    {
        is-verified: bool,
        is-paid: bool,
        payout-amount: uint
    }
)

;; -- Authorization Check --
(define-read-only (is-verifier (address principal))
    (is-eq address (var-get verifier-agent))
)

;; -- Create Campaign --
(define-public (create-campaign (reward-per-creator uint) (max-creators uint) (duration uint))
    (let
        (
            (campaign-id (var-get next-campaign-id))
            (total-required (* reward-per-creator max-creators))
        )
        ;; Transfer STX from brand to contract
        (try! (stx-transfer? total-required tx-sender (as-contract tx-sender)))
        
        (map-set campaigns campaign-id {
            brand: tx-sender,
            reward-per-creator: reward-per-creator,
            max-creators: max-creators,
            total-deposited: total-required,
            total-paid: u0,
            is-active: true,
            deadline: (+ block-height duration)
        })
        
        (var-set next-campaign-id (+ campaign-id u1))
        (ok campaign-id)
    )
)

;; -- Enroll in Campaign --
(define-public (enroll (campaign-id uint))
    (let
        (
            (campaign (unwrap! (map-get? campaigns campaign-id) (err u404)))
        )
        (asserts! (get is-active campaign) ERR_CAMPAIGN_NOT_ACTIVE)
        (asserts! (is-none (map-get? enrollments { campaign-id: campaign-id, creator: tx-sender })) ERR_ALREADY_ENROLLED)
        
        (ok (map-set enrollments { campaign-id: campaign-id, creator: tx-sender } {
            is-verified: false,
            is-paid: false,
            payout-amount: u0
        }))
    )
)

;; -- Verify and Release Payout --
;; Only callable by the verifier-agent
(define-public (verify-and-release (campaign-id uint) (creator principal) (is-valid bool) (payout-percent uint))
    (let
        (
            (campaign (unwrap! (map-get? campaigns campaign-id) (err u404)))
            (enrollment (unwrap! (map-get? enrollments { campaign-id: campaign-id, creator: creator }) ERR_NOT_ENROLLED))
            (reward (get reward-per-creator campaign))
            (payout-amount (/ (* reward payout-percent) u100))
        )
        (asserts! (is-verifier tx-sender) ERR_NOT_VERIFIER)
        (asserts! (not (get is-paid enrollment)) (err u106))
        
        (if (and is-valid (> payout-amount u0))
            (begin
                ;; Transfer STX to creator using as-contract to act as escrow
                (try! (as-contract (stx-transfer? payout-amount (as-contract tx-sender) creator)))
                
                (map-set campaigns campaign-id (merge campaign { total-paid: (+ (get total-paid campaign) payout-amount) }))
                (map-set enrollments { campaign-id: campaign-id, creator: creator } {
                    is-verified: true,
                    is-paid: true,
                    payout-amount: payout-amount
                })
                (ok true)
            )
            (begin
                (map-set enrollments { campaign-id: campaign-id, creator: creator } (merge enrollment { is-verified: false }))
                (ok false)
            )
        )
    )
)

;; -- Admin Functions --
(define-public (set-verifier (new-verifier principal))
    (begin
        (asserts! (is-eq tx-sender (var-get contract-owner)) ERR_NOT_OWNER)
        (ok (var-set verifier-agent new-verifier))
    )
)

(define-read-only (get-campaign (id uint))
    (map-get? campaigns id)
)

(define-read-only (get-enrollment (campaign-id uint) (creator principal))
    (map-get? enrollments { campaign-id: campaign-id, creator: creator })
)
