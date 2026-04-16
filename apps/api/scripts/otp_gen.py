import secrets

otp = f"{secrets.randbelow(1000000):06d}"
print(otp)
