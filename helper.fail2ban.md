root@vmi3118588:~# sudo fail2ban-client status sshd
Status for the jail: sshd
|- Filter
|  |- Currently failed: 2
|  |- Total failed:     68
|  - Journal matches:  _SYSTEMD_UNIT=ssh.service
- Actions
   |- Currently banned: 12
   |- Total banned:     12
   - Banned IP list:   103.191.92.72 103.23.199.128 45.148.10.151 141.98.11.166 195.178.110.15 186.96.145.241 213.209.159.159 45.148.10.121 91.224.92.54 45.148.10.141 125.212.192.194 45.148.10.147
root@vmi3118588:~# sudo cat /etc/fail2ban/jail.d/sshd.local
[sshd]
enabled = true
backend = systemd
journalmatch = _SYSTEMD_UNIT=ssh.service
port = ssh
filter = sshd
maxretry = 2
findtime = 24h
bantime = 1d

bantime.increment = true
bantime.factor = 5
bantime.max = 1w
bantime.rndtime = 3h
